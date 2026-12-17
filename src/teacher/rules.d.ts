declare module 'virtual:teacher-rules' {
  type Rule =
    import('../content/schemas').GameContent['przepisy']['przepisy'][number];
  const rules: Pick<Rule, 'id' | 'modul' | 'tytul'>[];
  export default rules;
}
