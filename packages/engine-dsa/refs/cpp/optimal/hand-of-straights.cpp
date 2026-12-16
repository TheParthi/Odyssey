bool solve(vector<int>& hand, int groupSize) {
    if (hand.size() % groupSize != 0) return false;
    map<int, int> count;
    for (int card : hand) count[card]++;
    vector<int> keys;
    for (auto& [k, c] : count) keys.push_back(k);
    for (int start : keys) {
        int need = count[start];
        if (need == 0) continue;
        for (long long v = start; v < (long long)start + groupSize; v++) {
            auto it = count.find((int)v);
            int have = it == count.end() ? 0 : it->second;
            if (have < need) return false;
            count[(int)v] = have - need;
        }
    }
    return true;
}
