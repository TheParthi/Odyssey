vector<int> solve(vector<int>& arr) {
    vector<int> a = arr;
    int comparisons = 0, swaps = 0;
    for (int i = 0; i + 1 < (int)a.size(); i++) {
        int minIndex = i;
        for (int j = i + 1; j < (int)a.size(); j++) {
            comparisons++;
            if (a[j] < a[minIndex]) minIndex = j;
        }
        if (minIndex != i) {
            swap(a[i], a[minIndex]);
            swaps++;
        }
    }
    return {comparisons, swaps};
}
