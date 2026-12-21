import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('shared_accounts')
export class SharedAccount {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ length: 100 })
  name: string;

  @Column('text')
  credentials: string;

  @Column('uuid')
  revision: string;
}
