vector<int> solve(int A, int B) {
    int memory[2] = {A, B};
    int* pA = &memory[0];
    int* pB = &memory[1];
    int valueA = *pA, valueB = *pB;
    *pA = valueB;
    *pB = valueA;
    return {*pA, *pB};
}
