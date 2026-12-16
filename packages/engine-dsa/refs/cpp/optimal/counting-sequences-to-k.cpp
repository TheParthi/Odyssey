int solve(vector<int>& nums, long long k) {
    int exps[7][3] = {{0,0,0},{0,0,0},{1,0,0},{0,1,0},{2,0,0},{0,0,1},{1,1,0}};
    int primes[3] = {2, 3, 5};
    int target[3] = {0, 0, 0};
    long long rest = k;
    for (int p = 0; p < 3; p++) while (rest % primes[p] == 0) { rest /= primes[p]; target[p]++; }
    if (rest != 1) return 0;
    map<array<int,3>, long long> ways;
    ways[{0, 0, 0}] = 1;
    for (int x : nums) {
        int* e = exps[x];
        map<array<int,3>, long long> next;
        for (auto& [key, cnt] : ways) {
            for (int s : {1, -1, 0}) {
                array<int,3> to = {key[0] + s * e[0], key[1] + s * e[1], key[2] + s * e[2]};
                next[to] += cnt;
            }
        }
        ways = next;
    }
    auto it = ways.find({target[0], target[1], target[2]});
    return it == ways.end() ? 0 : (int)it->second;
}
