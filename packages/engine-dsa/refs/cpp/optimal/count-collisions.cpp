int solve(string& directions) {
    int lo = 0, hi = (int)directions.size() - 1;
    while (lo <= hi && directions[lo] == 'L') lo++;
    while (hi >= lo && directions[hi] == 'R') hi--;
    int total = 0;
    for (int i = lo; i <= hi; i++) if (directions[i] != 'S') total++;
    return total;
}
