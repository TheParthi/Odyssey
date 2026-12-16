long long solve(vector<int>& nums, int k) {
    vector<int> a = nums;
    sort(a.rbegin(), a.rend());
    long long sum = 0, minOddIn = -1, minEvenIn = -1, maxOddOut = -1, maxEvenOut = -1, best = -1;
    for (int i = 0; i < k; i++) {
        sum += a[i];
        if (a[i] % 2 == 1) minOddIn = a[i]; else minEvenIn = a[i];
    }
    if (sum % 2 == 0) return sum;
    for (int i = k; i < (int)a.size(); i++) {
        if (a[i] % 2 == 1 && maxOddOut == -1) maxOddOut = a[i];
        else if (a[i] % 2 == 0 && maxEvenOut == -1) maxEvenOut = a[i];
    }
    if (maxEvenOut != -1) best = max(best, sum - minOddIn + maxEvenOut);
    if (minEvenIn != -1 && maxOddOut != -1) best = max(best, sum - minEvenIn + maxOddOut);
    return best;
}
