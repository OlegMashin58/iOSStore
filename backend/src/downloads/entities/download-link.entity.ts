import {
  Column,
  CreateDateColumn,
  Entity,
  JoinTable,
  ManyToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { App } from '../../apps/entities/app.entity.js';

@Entity('download_links')
export class DownloadLink {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    unique: true,
  })
  token: string;

  @ManyToMany(() => App, {
    onDelete: 'CASCADE',
  })
  @JoinTable({
    name: 'download_link_apps',
    joinColumn: {
      name: 'download_link_id',
      referencedColumnName: 'id',
    },
    inverseJoinColumn: {
      name: 'app_id',
      referencedColumnName: 'id',
    },
  })
  apps: App[];

  @Column()
  expiresAt: Date;

  @CreateDateColumn()
  createdAt: Date;
}
