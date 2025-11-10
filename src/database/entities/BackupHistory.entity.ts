import {Entity, PrimaryGeneratedColumn, Column, CreateDateColumn} from 'typeorm';

@Entity('backup_history')
export class BackupHistory {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({type: 'text'})
  backupType!: 'google_drive' | 'email' | 'local';

  @Column({type: 'int'})
  noteCount!: number;

  @Column({type: 'int'})
  fileSize!: number;

  @Column({type: 'text'})
  status!: 'success' | 'failed';

  @Column({type: 'text', nullable: true})
  errorMessage?: string;

  @CreateDateColumn()
  backupDate!: Date;
}
