static void swapValues(int* x, int* y) {
    int temp = *x;
    *x = *y;
    *y = temp;
}

vector<int> solve(int A, int B) {
    int a = A, b = B;
    int* pA = &a;
    int* pB = &b;
    swapValues(pA, pB);
    return {*pA, *pB};
}
