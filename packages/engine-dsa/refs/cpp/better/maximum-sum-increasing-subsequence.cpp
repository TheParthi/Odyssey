int solve(vector<int>& arr) {
    int n = arr.size();
    vector<long long> best(arr.begin(), arr.end());
    long long answer = 0;
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < i; j++)
            if (arr[j] < arr[i] && best[j] + arr[i] > best[i]) best[i] = best[j] + arr[i];
        answer = max(answer, best[i]);
    }
    return (int)answer;
}
