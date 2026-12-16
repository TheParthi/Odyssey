int pay(vector<int>& cost, int i) {
    if (i >= (int)cost.size()) return 0;
    int one = pay(cost, i + 1);
    int two = pay(cost, i + 2);
    return cost[i] + min(one, two);
}

int solve(vector<int>& cost) {
    return min(pay(cost, 0), pay(cost, 1));
}
