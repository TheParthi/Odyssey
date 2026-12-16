vector<int> solve(vector<vector<int>>& lists) {
    vector<pair<int, int>> all;
    for (int g = 0; g < (int)lists.size(); g++) for (int x : lists[g]) all.push_back({x, g});
    sort(all.begin(), all.end());
    vector<int> seen(lists.size(), 0);
    int covered = 0, lo = 0;
    vector<int> best{all[0].first, all.back().first};
    for (int hi = 0; hi < (int)all.size(); hi++) {
        if (seen[all[hi].second] == 0) covered++;
        seen[all[hi].second]++;
        while (covered == (int)lists.size()) {
            if ((long long)all[hi].first - all[lo].first < (long long)best[1] - best[0]) best = {all[lo].first, all[hi].first};
            seen[all[lo].second]--;
            if (seen[all[lo].second] == 0) covered--;
            lo++;
        }
    }
    return best;
}
