string solve(int A, int B) {
    if (A == B) return "Equal";
    return to_string(A > B ? A : B);
}
