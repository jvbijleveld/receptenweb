/** Een ID-token zonder geldige handtekening; genoeg voor de frontend, die alleen de inhoud leest. */
export function idToken(email: string, id = ''): string {
  return `${btoa('{}')}.${btoa(JSON.stringify({ email, jti: id }))}.x`;
}
