/** Message d'erreur affiché sous un champ de formulaire. */
export const FieldError = ({ id, message }: { id?: string; message?: string }) =>
    message ? <p id={id} className="text-xs text-destructive">{message}</p> : null;
