static int bestSplit(const vector<int>& pages, int start, int left) {
    int n = pages.size();
    if (left == 1) {
        int rest = 0;
        for (int i = start; i < n; i++) rest += pages[i];
        return rest;
    }
    int answer = INT_MAX;
    int run = 0;
    for (int end = start; end <= n - left; end++) {
        run += pages[end];
        int worst = max(run, bestSplit(pages, end + 1, left - 1));
        answer = min(answer, worst);
    }
    return answer;
}

int solve(vector<int>& pages, int m) {
    if (m > (int)pages.size()) return -1;
    return bestSplit(pages, 0, m);
}
