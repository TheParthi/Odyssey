vector<int> solve(int A, int B) {
    A = (int)((unsigned)A + (unsigned)B);
    B = (int)((unsigned)A - (unsigned)B);
    A = (int)((unsigned)A - (unsigned)B);
    return {A, B};
}
