import java.util.*;

class Solution {
    public int[] solve(int[] deadline, int[] profit) {
        int n = profit.length;
        Integer[] order = new Integer[n];
        for (int i = 0; i < n; i++) order[i] = i;
        Arrays.sort(order, (a, b) -> Integer.compare(profit[b], profit[a]));
        int maxD = 0;
        for (int d : deadline) maxD = Math.max(maxD, d);
        int[] slot = new int[maxD + 1];
        Arrays.fill(slot, -1);
        int count = 0, total = 0;
        for (int j : order) {
            for (int t = deadline[j]; t >= 1; t--) {
                if (slot[t] == -1) {
                    slot[t] = j;
                    count++;
                    total += profit[j];
                    break;
                }
            }
        }
        return new int[]{count, total};
    }
}