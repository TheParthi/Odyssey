class Solution {
    public int solve(String s) {
        int n = s.length();
        if (n > 26) return -1;
        boolean[] used = new boolean[26];
        int[] flow = new int[26];
        int total = 0;
        for (int i = 0; i < n; i++) {
            int v = s.charAt(i) - 'a';
            int bestCost = Integer.MAX_VALUE, bestTo = v, bestDir = 1;
            int cost = 0, w = v, ahead = 0;
            for (int f : flow) if (f < 0) ahead++;
            for (int k = 0; k < 26 && cost - ahead < bestCost; k++) {
                if (!used[w] && cost < bestCost) { bestCost = cost; bestTo = w; bestDir = 1; }
                cost += flow[w] >= 0 ? 1 : -1;
                ahead -= flow[w] < 0 ? 1 : 0;
                w = (w + 1) % 26;
            }
            cost = 0; w = v; ahead = 0;
            for (int f : flow) if (f > 0) ahead++;
            for (int k = 0; k < 26 && cost - ahead < bestCost; k++) {
                if (!used[w] && cost < bestCost) { bestCost = cost; bestTo = w; bestDir = -1; }
                w = (w + 25) % 26;
                cost += flow[w] <= 0 ? 1 : -1;
                ahead -= flow[w] > 0 ? 1 : 0;
            }
            for (int x = v; x != bestTo; x = (x + bestDir + 26) % 26) {
                if (bestDir == 1) flow[x]++; else flow[(x + 25) % 26]--;
            }
            used[bestTo] = true;
            total += bestCost;
        }
        return total;
    }
}
