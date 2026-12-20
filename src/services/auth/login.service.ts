import { UnauthorizedError } from "../../shared/errors/app-error.ts";
import { hasToken } from "../../utils/hash-token.ts";
import { comparePassword } from "../../utils/password.ts";
import { generateRefreshToken } from "../../utils/token.ts";
import type { UserRepositoryInterface } from "./ports/user.repository.ts";
import type { RefreshTokenRepositoryInterface } from "./ports/refresh-token.repository.ts";

type UserRole = "USER" | "ADMIN" | "PLAYER";

type SignAccessToken = (
	email: string,
	userId: string,
	role: UserRole,
) => string;

export class LoginService {
	private readonly users: UserRepositoryInterface;
	private readonly refreshTokens: RefreshTokenRepositoryInterface;
	private readonly signAccessToken: SignAccessToken;

	constructor(
		users: UserRepositoryInterface,
		refreshTokens: RefreshTokenRepositoryInterface,
		signAccessToken: SignAccessToken,
	) {
		this.users = users;
		this.refreshTokens = refreshTokens;
		this.signAccessToken = signAccessToken;
	}

	 async execute(email: string, password: string) {
		const userRecord = await this.users.findByEmail(email);

		if (!userRecord) {
			throw new UnauthorizedError("Email ou senha errada");
		}

		const passwordMatches = await comparePassword(
			password,
			userRecord.password,
		);

		if (!passwordMatches) {
			throw new UnauthorizedError("Email ou senha errada");
		}

		const accessToken = this.signAccessToken(
			userRecord.email,
			userRecord.id,
			userRecord.role,
		);
		const rawRefreshToken = generateRefreshToken();
		const refreshTokenExpiresAt = new Date(
			Date.now() + 1000 * 60 * 60 * 24 * 7,
		);

		await this.refreshTokens.createRefreshToken({
			userId: userRecord.id,
			tokenHash: hasToken(rawRefreshToken),
			expiresAt: refreshTokenExpiresAt,
		});

		return {
			accessToken,
			refreshToken: rawRefreshToken,
			role: userRecord.role,
		};
	}
}