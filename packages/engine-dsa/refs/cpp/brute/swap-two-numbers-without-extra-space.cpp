vector<int> solve(int A, int B) {
    int temp = A;
    A = B;
    B = temp;
    return {A, B};
}
