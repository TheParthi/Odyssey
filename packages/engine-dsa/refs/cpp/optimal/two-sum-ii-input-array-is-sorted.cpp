vector<int> solve(vector<int>& numbers, int target) {
    int lo = 0, hi = (int)numbers.size() - 1;
    long long s = (long long)numbers[lo] + numbers[hi];
    while (s != target) {
        if (s < target) lo++;
        else hi--;
        s = (long long)numbers[lo] + numbers[hi];
    }
    return {lo + 1, hi + 1};
}
