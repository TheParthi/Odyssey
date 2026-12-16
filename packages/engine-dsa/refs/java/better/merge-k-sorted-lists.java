import java.util.*;

class Solution {
    public int[] solve(int[][] lists) {
        int[] merged = new int[0];
        for (int[] list : lists) {
            int[] next = new int[merged.length + list.length];
            int i = 0, j = 0, p = 0;
            while (i < merged.length || j < list.length) {
                if (j >= list.length || (i < merged.length && merged[i] <= list[j])) next[p++] = merged[i++];
                else next[p++] = list[j++];
            }
            merged = next;
        }
        return merged;
    }
}
