import React, {useState, useEffect} from 'react';
import {View, StyleSheet, ScrollView, Text} from 'react-native';
import {List, Switch, Divider, Button} from 'react-native-paper';
import {useNavigation} from '@react-navigation/native';
import {DatabaseService} from '../database/DatabaseService';
import {Settings} from '../database/entities/Settings.entity';
import {useThemeStore} from '../store/themeStore';

export const SettingsScreen = () => {
  const navigation = useNavigation();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [stats, setStats] = useState({
    totalNotes: 0,
    archivedNotes: 0,
    favoriteNotes: 0,
  });

  const theme = useThemeStore(state => state.theme);
  const setTheme = useThemeStore(state => state.setTheme);

  const dbService = DatabaseService.getInstance();

  useEffect(() => {
    loadSettings();
    loadStats();
  }, []);

  const loadSettings = async () => {
    try {
      const loadedSettings = await dbService.getSettings();
      setSettings(loadedSettings);
      setTheme(loadedSettings.theme);
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  };

  const loadStats = async () => {
    try {
      const statistics = await dbService.getStatistics();
      setStats(statistics);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const updateSetting = async (key: string, value: any) => {
    try {
      await dbService.updateSettings({[key]: value});
      loadSettings();
    } catch (error) {
      console.error('Failed to update setting:', error);
    }
  };

  const handleThemeChange = async (newTheme: 'light' | 'dark') => {
    setTheme(newTheme);
    await updateSetting('theme', newTheme);
  };

  const handleFontSizeChange = async (size: 'small' | 'medium' | 'large') => {
    await updateSetting('fontSize', size);
  };

  const handleAutoSaveToggle = async (value: boolean) => {
    await updateSetting('autoSave', value ? 1 : 0);
  };

  const navigateToBackup = () => {
    navigation.navigate('Backup' as never);
  };

  if (!settings) {
    return null;
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      {/* Statistics Section */}
      <List.Section>
        <List.Subheader>Statistics</List.Subheader>
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.totalNotes}</Text>
            <Text style={styles.statLabel}>Total Notes</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.favoriteNotes}</Text>
            <Text style={styles.statLabel}>Favorites</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.archivedNotes}</Text>
            <Text style={styles.statLabel}>Archived</Text>
          </View>
        </View>
      </List.Section>

      <Divider />

      {/* Appearance Section */}
      <List.Section>
        <List.Subheader>Appearance</List.Subheader>
        <List.Item
          title="Theme"
          description={theme === 'light' ? 'Light' : 'Dark'}
          left={props => <List.Icon {...props} icon="theme-light-dark" />}
          right={() => (
            <Switch
              value={theme === 'dark'}
              onValueChange={value =>
                handleThemeChange(value ? 'dark' : 'light')
              }
            />
          )}
        />
        <List.Item
          title="Font Size"
          description={
            settings.fontSize.charAt(0).toUpperCase() + settings.fontSize.slice(1)
          }
          left={props => <List.Icon {...props} icon="format-size" />}
        />
      </List.Section>

      <Divider />

      {/* Editor Section */}
      <List.Section>
        <List.Subheader>Editor</List.Subheader>
        <List.Item
          title="Auto-save"
          description="Automatically save notes while typing"
          left={props => <List.Icon {...props} icon="content-save-auto" />}
          right={() => (
            <Switch
              value={settings.autoSave === 1}
              onValueChange={handleAutoSaveToggle}
            />
          )}
        />
        <List.Item
          title="Auto-save Interval"
          description={`${settings.autoSaveInterval / 1000} seconds`}
          left={props => <List.Icon {...props} icon="timer" />}
        />
      </List.Section>

      <Divider />

      {/* Backup Section */}
      <List.Section>
        <List.Subheader>Backup & Data</List.Subheader>
        <List.Item
          title="Backup & Restore"
          description="Manage your backups"
          left={props => <List.Icon {...props} icon="backup-restore" />}
          onPress={navigateToBackup}
          right={props => <List.Icon {...props} icon="chevron-right" />}
        />
        {settings.lastBackup && (
          <List.Item
            title="Last Backup"
            description={new Date(settings.lastBackup).toLocaleString()}
            left={props => <List.Icon {...props} icon="clock-outline" />}
          />
        )}
      </List.Section>

      <Divider />

      {/* About Section */}
      <List.Section>
        <List.Subheader>About</List.Subheader>
        <List.Item
          title="Version"
          description="1.0.0"
          left={props => <List.Icon {...props} icon="information" />}
        />
        <List.Item
          title="Privacy Policy"
          description="Your data stays on your device"
          left={props => <List.Icon {...props} icon="shield-check" />}
        />
      </List.Section>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          SmartNotes - Your private, local-first note app
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
  },
  statsContainer: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  statNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#3B82F6',
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  footer: {
    padding: 32,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
  },
});
