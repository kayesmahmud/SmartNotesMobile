import {Entity, PrimaryGeneratedColumn, Column, UpdateDateColumn} from 'typeorm';

@Entity('settings')
export class Settings {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({type: 'text', default: 'light'})
  theme!: 'light' | 'dark' | 'auto';

  @Column({type: 'text', default: 'medium'})
  fontSize!: 'small' | 'medium' | 'large';

  @Column({type: 'int', default: 1})
  autoSave!: number;

  @Column({type: 'int', default: 3000})
  autoSaveInterval!: number;

  @Column({type: 'int', default: 0})
  autoBackup!: number;

  @Column({type: 'text', nullable: true})
  lastBackup?: string;

  @Column({type: 'text', nullable: true})
  googleDriveAccount?: string;

  @Column({type: 'text', default: 'general'})
  defaultFolder!: string;

  @Column({type: 'text', default: 'general'})
  defaultCategory!: string;

  @UpdateDateColumn()
  updatedAt!: Date;
}
