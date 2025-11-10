import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('notes')
export class Note {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({type: 'text'})
  title!: string;

  @Column({type: 'text'})
  content!: string;

  @Column({type: 'text'})
  contentPlain!: string;

  @Column({type: 'text', default: 'blue'})
  color!: string;

  @Column({type: 'text', default: 'medium'})
  priority!: 'low' | 'medium' | 'high' | 'urgent';

  @Column({type: 'text', default: 'general'})
  category!: string;

  @Column({type: 'text', nullable: true})
  folderId?: string;

  @Column({type: 'simple-json', nullable: true})
  tags?: string[];

  @Column({type: 'int', default: 0})
  isFavorite!: number;

  @Column({type: 'int', default: 0})
  isArchived!: number;

  @Column({type: 'int', default: 0})
  wordCount!: number;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @Column({nullable: true})
  deletedAt?: Date;
}
