static long long gcdll(long long a, long long b) { while (b != 0) { long long t = a % b; a = b; b = t; } return a; }

int solve(vector<int>& candies, vector<int>& costs) {
    int tags = 1;
    long long g = (long long)candies[0] * costs[0];
    long long l = costs[0];
    for (size_t i = 1; i < candies.size(); i++) {
        long long ng = gcdll(g, (long long)candies[i] * costs[i]);
        long long nl = l / gcdll(l, costs[i]) * costs[i];
        if (ng % nl == 0) { g = ng; l = nl; }
        else { tags++; g = (long long)candies[i] * costs[i]; l = costs[i]; }
    }
    return tags;
}
