import argon2 from 'argon2';

export const hashPassword = (password) => {
  return argon2.hash(password, { type: argon2.argon2id });
};

export const verifyPassword = async (password, storedHash) => {
  try {
    return await argon2.verify(storedHash, password);
  } catch (error) {
    console.error(error);
    return false;
  }
};
