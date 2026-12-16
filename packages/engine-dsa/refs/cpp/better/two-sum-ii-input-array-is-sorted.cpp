vector<int> solve(vector<int>& numbers, int target) {
    for (int i = 0; i < (int)numbers.size(); i++) {
        int need = target - numbers[i];
        int lo = i + 1, hi = (int)numbers.size() - 1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if (numbers[mid] == need) return {i + 1, mid + 1};
            else if (numbers[mid] < need) lo = mid + 1;
            else hi = mid - 1;
        }
    }
    return {};
}
