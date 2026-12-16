import java.util.*;

class Solution {
    public int[] solve(int[][] lists) {
        int total = 0;
        for (int[] l : lists) total += l.length;
        int[] all = new int[total];
        int p = 0;
        for (int[] l : lists) for (int x : l) all[p++] = x;
        Arrays.sort(all);
        return all;
    }
}
