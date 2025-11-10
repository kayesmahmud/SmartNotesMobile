import React, {useState, useEffect} from 'react';
import {View, StyleSheet, ScrollView, Text, Alert} from 'react-native';
import {Button, List, Card, ActivityIndicator} from 'react-native-paper';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import {DatabaseService} from '../database/DatabaseService';
import {BackupHistory} from '../database/entities/BackupHistory.entity';

export const BackupScreen = () => {
  const [backupHistory, setBackupHistory] = useState<BackupHistory[]>([]);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);

  const dbService = DatabaseService.getInstance();

  useEffect(() => {
    loadBackupHistory();
  }, []);

  const loadBackupHistory = async () => {
    try {
      const history = await dbService.getBackupHistory();
      setBackupHistory(history);
    } catch (error) {
      console.error('Failed to load backup history:', error);
    }
  };

  const handleLocalBackup = async () => {
    setIsBackingUp(true);
    try {
      // Export database to JSON
      const backupData = await dbService.exportDatabase();

      // Create file path
      const fileName = `SmartNotes_Backup_${Date.now()}.json`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;

      // Write file
      await FileSystem.writeAsStringAsync(fileUri, backupData, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      // Log backup
      await dbService.logBackup(
        'local',
        JSON.parse(backupData).data.notes.length,
        backupData.length,
        'success',
      );

      // Share file
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/json',
          dialogTitle: 'Save SmartNotes Backup',
        });
      }

      loadBackupHistory();
      Alert.alert('Success', 'Backup created successfully!');
    } catch (error) {
      console.error('Backup failed:', error);
      Alert.alert('Error', 'Failed to create backup');
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleEmailBackup = async () => {
    setIsBackingUp(true);
    try {
      const backupData = await dbService.exportDatabase();
      const notes = JSON.parse(backupData).data.notes;

      // Create HTML backup
      let html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>SmartNotes Backup</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; max-width: 800px; margin: 0 auto; }
            .note { margin: 20px 0; padding: 15px; border: 1px solid #ddd; border-radius: 8px; }
            .note-title { font-size: 20px; font-weight: bold; margin-bottom: 10px; }
            .note-meta { font-size: 12px; color: #666; margin-bottom: 10px; }
            .note-content { line-height: 1.6; }
          </style>
        </head>
        <body>
          <h1>SmartNotes Backup</h1>
          <p>Exported on ${new Date().toLocaleString()}</p>
          <p>Total Notes: ${notes.length}</p>
          <hr>
      `;

      notes.forEach((note: any) => {
        html += `
          <div class="note">
            <div class="note-title">${note.title || 'Untitled'}</div>
            <div class="note-meta">
              Category: ${note.category} | Priority: ${note.priority} |
              Created: ${new Date(note.createdAt).toLocaleDateString()}
            </div>
            <div class="note-content">${note.content}</div>
          </div>
        `;
      });

      html += '</body></html>';

      const fileName = `SmartNotes_Backup_${Date.now()}.html`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;
      await FileSystem.writeAsStringAsync(fileUri, html, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      await dbService.logBackup('email', notes.length, html.length, 'success');

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'text/html',
          dialogTitle: `SmartNotes Backup - ${notes.length} notes`,
        });
      }

      loadBackupHistory();
      Alert.alert('Success', 'Backup created successfully!');
    } catch (error) {
      console.error('Email backup failed:', error);
      Alert.alert('Error', 'Failed to create email backup');
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleGoogleDriveBackup = async () => {
    Alert.alert(
      'Coming Soon',
      'Google Drive backup will be available in the next update!',
    );
  };

  const handleRestore = async () => {
    Alert.alert(
      'Restore Backup',
      'Restoring a backup will replace all current notes. This cannot be undone.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Restore',
          style: 'destructive',
          onPress: performRestore,
        },
      ],
    );
  };

  const performRestore = async () => {
    setIsRestoring(true);
    try {
      // In a real implementation, you would:
      // 1. Use a file picker to select the backup file
      // 2. Read the file content
      // 3. Import it to the database

      Alert.alert(
        'Info',
        'Please select a backup file from your device to restore',
      );
    } catch (error) {
      console.error('Restore failed:', error);
      Alert.alert('Error', 'Failed to restore backup');
    } finally {
      setIsRestoring(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Title title="Create Backup" subtitle="Save your notes safely" />
        <Card.Content>
          <Button
            mode="contained"
            onPress={handleLocalBackup}
            loading={isBackingUp}
            disabled={isBackingUp || isRestoring}
            style={styles.button}
            icon="file-export">
            Export to File
          </Button>

          <Button
            mode="contained"
            onPress={handleEmailBackup}
            loading={isBackingUp}
            disabled={isBackingUp || isRestoring}
            style={styles.button}
            icon="email">
            Email Backup
          </Button>

          <Button
            mode="outlined"
            onPress={handleGoogleDriveBackup}
            disabled={isBackingUp || isRestoring}
            style={styles.button}
            icon="google-drive">
            Backup to Google Drive (Coming Soon)
          </Button>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Title title="Restore Backup" subtitle="Restore from a backup file" />
        <Card.Content>
          <Button
            mode="outlined"
            onPress={handleRestore}
            loading={isRestoring}
            disabled={isBackingUp || isRestoring}
            style={styles.button}
            icon="file-import">
            Import from File
          </Button>
        </Card.Content>
      </Card>

      <List.Section>
        <List.Subheader>Backup History</List.Subheader>
        {backupHistory.length === 0 ? (
          <Text style={styles.emptyText}>No backups yet</Text>
        ) : (
          backupHistory.map(backup => (
            <List.Item
              key={backup.id}
              title={`${backup.backupType.toUpperCase()} Backup`}
              description={`${backup.noteCount} notes • ${formatFileSize(
                backup.fileSize,
              )} • ${new Date(backup.backupDate).toLocaleString()}`}
              left={props => (
                <List.Icon
                  {...props}
                  icon={
                    backup.status === 'success'
                      ? 'check-circle'
                      : 'alert-circle'
                  }
                  color={backup.status === 'success' ? '#10B981' : '#EF4444'}
                />
              )}
            />
          ))
        )}
      </List.Section>

      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>💡 About Backups</Text>
        <Text style={styles.infoText}>
          • All your notes are stored locally on your device
        </Text>
        <Text style={styles.infoText}>
          • Create backups regularly to prevent data loss
        </Text>
        <Text style={styles.infoText}>
          • You can export to files, email, or Google Drive (coming soon)
        </Text>
        <Text style={styles.infoText}>
          • Your data stays private - we never see your notes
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
  card: {
    margin: 16,
    marginBottom: 8,
  },
  button: {
    marginTop: 12,
  },
  emptyText: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    padding: 16,
  },
  infoCard: {
    margin: 16,
    padding: 16,
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E40AF',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#1E40AF',
    marginBottom: 8,
    lineHeight: 20,
  },
});
