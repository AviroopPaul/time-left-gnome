import GLib from 'gi://GLib';
import St from 'gi://St';
import Clutter from 'gi://Clutter';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

const MONTH_NAMES = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const MONTH_NAMES_FULL = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
];

const POSITION_MAP = {
    'left': 'left',
    'center': 'center',
    'right': 'right',
};

/**
 * Build a unicode progress bar using full-width block characters.
 * Uses █ for filled and ░ for empty — both are full-width so
 * there are no visual gaps between characters.
 * @param {number} pct - Percentage (0-100)
 * @param {number} width - Bar width in characters
 * @returns {{filled: string, empty: string, text: string}}
 */
function _buildBar(pct, width) {
    const clamped = Math.max(0, Math.min(100, pct));
    const filledCount = Math.round((clamped / 100) * width);
    const emptyCount = width - filledCount;

    const filled = '█'.repeat(filledCount);
    const empty = '░'.repeat(emptyCount);
    return {filled, empty, text: filled + empty};
}

function _isLeapYear(year) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function _daysInYear(year) {
    return _isLeapYear(year) ? 366 : 365;
}

function _daysInMonth(year, month) {
    return new Date(year, month + 1, 0).getDate();
}

function _dayOfYear(date) {
    const start = new Date(date.getFullYear(), 0, 0);
    const diff = date - start;
    return Math.floor(diff / (1000 * 60 * 60 * 24));
}

function _getPercentages() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const dayOfMonth = now.getDate();
    const dayOfWeek = now.getDay(); // 0=Sun, 1=Mon, ...

    // Elapsed percentages — how much of the period has passed
    const totalDaysYear = _daysInYear(year);
    const elapsedDaysYear = _dayOfYear(now);
    const yearPct = Math.round((elapsedDaysYear / totalDaysYear) * 100);

    const totalDaysMonth = _daysInMonth(year, month);
    const monthPct = Math.round((dayOfMonth / totalDaysMonth) * 100);

    const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const weekPct = Math.round(((daysSinceMonday + 1) / 7) * 100);

    return {
        year,
        monthShort: MONTH_NAMES[month],
        monthFull: MONTH_NAMES_FULL[month],
        yearPct,
        monthPct,
        weekPct,
    };
}

export default class TimeLeftExtension extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._indicator = new PanelMenu.Button(0.5, 'Time Left', false);

        // Top bar label
        this._label = new St.Label({
            text: '',
            y_align: Clutter.ActorAlign.CENTER,
            style_class: 'time-left-label',
        });
        this._indicator.add_child(this._label);

        this._applyFontSize();
        this._indicator.menu.box.add_style_class_name('time-left-menu');
        this._buildMenu();
        this._update();

        this._timerId = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 60, () => {
            this._update();
            return GLib.SOURCE_CONTINUE;
        });

        this._addToPanel();

        this._settingsChangedId = this._settings.connect('changed::position', () => {
            this._repositionIndicator();
        });
        this._fontChangedId = this._settings.connect('changed::font-size', () => {
            this._applyFontSize();
        });
    }

    disable() {
        if (this._settingsChangedId) {
            this._settings.disconnect(this._settingsChangedId);
            this._settingsChangedId = null;
        }
        if (this._fontChangedId) {
            this._settings.disconnect(this._fontChangedId);
            this._fontChangedId = null;
        }
        if (this._timerId) {
            GLib.source_remove(this._timerId);
            this._timerId = null;
        }
        if (this._indicator) {
            this._indicator.destroy();
            this._indicator = null;
        }
        this._settings = null;
        this._label = null;
        this._popupRows = null;
    }

    _applyFontSize() {
        const size = this._settings.get_int('font-size');
        this._label.set_style(`font-size: ${size}px;`);
    }

    _addToPanel() {
        const position = this._settings.get_string('position');
        const box = POSITION_MAP[position] || 'center';
        Main.panel.addToStatusArea(this.metadata.uuid, this._indicator, -1, box);
    }

    _repositionIndicator() {
        if (!this._indicator)
            return;

        const container = this._indicator.get_parent();
        if (container)
            container.remove_child(this._indicator);

        const position = this._settings.get_string('position');
        const box = POSITION_MAP[position] || 'center';
        const panelBox = Main.panel[`_${box}Box`];
        if (panelBox)
            panelBox.add_child(this._indicator);
    }

    _buildMenu() {
        const section = new St.BoxLayout({
            vertical: true,
            style_class: 'tl-section',
        });

        this._popupRows = {
            year: this._createPopupRow(section),
            month: this._createPopupRow(section),
            week: this._createPopupRow(section),
        };

        const menuItem = new PopupMenu.PopupBaseMenuItem({
            reactive: false,
            can_focus: false,
        });
        menuItem.add_child(section);
        this._indicator.menu.addMenuItem(menuItem);
    }

    _createPopupRow(container) {
        const row = new St.BoxLayout({style_class: 'tl-row'});

        const label = new St.Label({
            text: '',
            style_class: 'tl-row-label',
            y_align: Clutter.ActorAlign.CENTER,
        });
        row.add_child(label);

        // Bar container with filled + empty segments
        const barBox = new St.BoxLayout({
            style_class: 'tl-bar-box',
            y_align: Clutter.ActorAlign.CENTER,
        });

        const barFilled = new St.Label({
            text: '',
            style_class: 'tl-bar-filled',
            y_align: Clutter.ActorAlign.CENTER,
        });
        barBox.add_child(barFilled);

        const barEmpty = new St.Label({
            text: '',
            style_class: 'tl-bar-empty',
            y_align: Clutter.ActorAlign.CENTER,
        });
        barBox.add_child(barEmpty);

        row.add_child(barBox);

        const pctLabel = new St.Label({
            text: '',
            style_class: 'tl-row-pct',
            y_align: Clutter.ActorAlign.CENTER,
        });
        row.add_child(pctLabel);

        container.add_child(row);
        return {label, barFilled, barEmpty, pctLabel};
    }

    _update() {
        const p = _getPercentages();

        // Top bar: compact bars (6 chars wide)
        const yBar = _buildBar(p.yearPct, 6);
        const mBar = _buildBar(p.monthPct, 6);
        const wBar = _buildBar(p.weekPct, 6);

        this._label.set_text(
            `${p.year} ${yBar.text} ${p.yearPct}%` +
            `   ${p.monthShort} ${mBar.text} ${p.monthPct}%` +
            `   Wk ${wBar.text} ${p.weekPct}%`
        );

        // Popup rows: wider bars (12 chars)
        const yPopup = _buildBar(p.yearPct, 12);
        const mPopup = _buildBar(p.monthPct, 12);
        const wPopup = _buildBar(p.weekPct, 12);

        this._popupRows.year.label.set_text(p.year.toString());
        this._popupRows.year.barFilled.set_text(yPopup.filled);
        this._popupRows.year.barEmpty.set_text(yPopup.empty);
        this._popupRows.year.pctLabel.set_text(`${p.yearPct}% done`);

        this._popupRows.month.label.set_text(p.monthFull);
        this._popupRows.month.barFilled.set_text(mPopup.filled);
        this._popupRows.month.barEmpty.set_text(mPopup.empty);
        this._popupRows.month.pctLabel.set_text(`${p.monthPct}% done`);

        this._popupRows.week.label.set_text('Week');
        this._popupRows.week.barFilled.set_text(wPopup.filled);
        this._popupRows.week.barEmpty.set_text(wPopup.empty);
        this._popupRows.week.pctLabel.set_text(`${p.weekPct}% done`);
    }
}
