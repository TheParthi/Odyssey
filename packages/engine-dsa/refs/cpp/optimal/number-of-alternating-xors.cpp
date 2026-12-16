int solve(vector<int>& nums, int target1, int target2) {
    const long long MOD = 1000000007LL;
    unordered_map<int, long long> needOne, needTwo;
    needOne[0] = 1;
    int pre = 0;
    long long endOne = 0, endTwo = 0;
    for (int x : nums) {
        pre ^= x;
        auto i1 = needOne.find(pre ^ target1);
        endOne = i1 == needOne.end() ? 0 : i1->second;
        auto i2 = needTwo.find(pre ^ target2);
        endTwo = i2 == needTwo.end() ? 0 : i2->second;
        needTwo[pre] = (needTwo[pre] + endOne) % MOD;
        needOne[pre] = (needOne[pre] + endTwo) % MOD;
    }
    return (int)((endOne + endTwo) % MOD);
}
