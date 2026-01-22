import bcrypt from 'bcryptjs';
import { User } from '../entities/User';
import { UserRepository } from '../repositories/UserRepository';
import { SyncService } from './SyncService';

export class UserService {
  private userRepository: UserRepository;
  private syncService: SyncService;

  constructor() {
    this.userRepository = new UserRepository();
    this.syncService = new SyncService();
  }

  async findById(id: string): Promise<User | null> {
    return this.userRepository.findById(id);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findByEmail(email);
  }

  async createUser(email: string, password: string): Promise<User> {
    const hashedPassword = await bcrypt.hash(password, 10);
    return this.userRepository.create({
      email,
      password: hashedPassword
    });
  }

  async validatePassword(user: User, password: string): Promise<boolean> {
    return bcrypt.compare(password, user.password);
  }

  /**
   * Connects user's Todoist account and performs initial sync.
   */
  async connectTodoist(userId: string, todoistToken: string): Promise<{ projects: number; tasks: number }> {
    await this.userRepository.update(userId, { todoistToken });
    
    // Perform initial bulk sync
    return this.syncService.performInitialSync(userId);
  }

  async disconnectTodoist(userId: string): Promise<void> {
    await this.userRepository.update(userId, { todoistToken: '' });
  }
}
