import Adw from 'gi://Adw';
import Gtk from 'gi://Gtk';
import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class TimeLeftPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();

        const page = new Adw.PreferencesPage();

        // Appearance group
        const appearanceGroup = new Adw.PreferencesGroup({
            title: 'Appearance',
        });

        const fontRow = new Adw.SpinRow({
            title: 'Font Size',
            subtitle: 'Size in pixels for the panel label',
            adjustment: new Gtk.Adjustment({
                lower: 10,
                upper: 30,
                step_increment: 1,
                value: settings.get_int('font-size'),
            }),
        });

        fontRow.connect('notify::value', () => {
            settings.set_int('font-size', fontRow.get_value());
        });

        appearanceGroup.add(fontRow);
        page.add(appearanceGroup);

        // Position group
        const group = new Adw.PreferencesGroup({
            title: 'Position',
        });

        const row = new Adw.ComboRow({
            title: 'Panel Position',
            subtitle: 'Left, center, or right side of the top bar',
        });

        const model = new Gtk.StringList();
        model.append('Left');
        model.append('Center');
        model.append('Right');
        row.set_model(model);

        const posMap = {'left': 0, 'center': 1, 'right': 2};
        const valMap = ['left', 'center', 'right'];
        row.set_selected(posMap[settings.get_string('position')] ?? 1);

        row.connect('notify::selected', () => {
            settings.set_string('position', valMap[row.get_selected()]);
        });

        group.add(row);
        page.add(group);
        window.add(page);
    }
}
