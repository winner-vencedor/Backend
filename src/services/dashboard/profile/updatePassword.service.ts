import { NotFoundError } from "../../../shared/errors/app-error.ts";
import type { ProfileRepository } from "./ports/profile.repository.ts";
import { comparePassword, hashPassword } from "../../../utils/password.ts";

export class UpdatePasswordService {
  private readonly profileRepository: ProfileRepository;
  constructor(profileRepository: ProfileRepository) {
    this.profileRepository = profileRepository;
  }

  async updatePasswordProfile(
    password: string,
    newPassword: string,
    requestUserSub: string
  ) {
    const user = await this.profileRepository.findByPassword(requestUserSub);

    if (!user) {
      throw new NotFoundError("user not found");
    }

    const isPasswordIsValid = await comparePassword(password,user.password);

    if (!isPasswordIsValid) {
      throw new NotFoundError("password is incorrect");
    }

    const newPasswordHash = await hashPassword(newPassword);

    await this.profileRepository.updatePassword(newPasswordHash, user.id);
  }
}
