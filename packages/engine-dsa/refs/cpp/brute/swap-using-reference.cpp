static pair<int, int> swapCopies(int x, int y) {
    return {y, x};
}

vector<int> solve(int A, int B) {
    auto p = swapCopies(A, B);
    A = p.first;
    B = p.second;
    return {A, B};
}
