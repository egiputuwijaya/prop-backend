import * as bcrypt from 'bcrypt';

export async function verifyRecoveryCode(
  storedCodes: string[] = [],
  inputCode: string,
): Promise<boolean> {
  return storedCodes.includes(inputCode);
}

export async function consumeRecoveryCode(
  storedCodes: string[] = [],
  inputCode: string,
): Promise<string[]> {
  const updatedCodes: string[] = []; 

  for (const code of storedCodes) {
    const isMatch = await bcrypt.compare(inputCode, code);

    if (!isMatch) {
      updatedCodes.push(code); 
    }
  }

  return updatedCodes;
}
