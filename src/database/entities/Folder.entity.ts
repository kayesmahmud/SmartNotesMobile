import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('folders')
export class Folder {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({type: 'text', unique: true})
  name!: string;

  @Column({type: 'text', default: 'gray'})
  color!: string;

  @Column({type: 'int', default: 0})
  sortOrder!: number;

  @Column({type: 'text', nullable: true})
  parentId?: string;

  @Column({type: 'int', default: 0})
  noteCount!: number;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
