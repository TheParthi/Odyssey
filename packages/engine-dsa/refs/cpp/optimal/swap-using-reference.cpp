static void swapValues(int& first, int& second) {
    int temp = first;
    first = second;
    second = temp;
}

vector<int> solve(int A, int B) {
    int a = A, b = B;
    swapValues(a, b);
    return {a, b};
}
