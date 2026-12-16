import java.util.*;

class Solution {
    public int[] solve(int[] arr) {
        int n = arr.length;
        if (n == 0) return new int[0];
        int[] len = new int[n];
        int[] parent = new int[n];
        for (int i = 0; i < n; i++) {
            len[i] = 1;
            parent[i] = i;
            for (int j = 0; j < i; j++) {
                if (arr[j] < arr[i] && len[j] + 1 > len[i]) {
                    len[i] = len[j] + 1;
                    parent[i] = j;
                }
            }
        }
        int end = 0;
        for (int i = 1; i < n; i++) if (len[i] > len[end]) end = i;
        int[] out = new int[len[end]];
        int k = out.length - 1;
        out[k--] = arr[end];
        while (parent[end] != end) {
            end = parent[end];
            out[k--] = arr[end];
        }
        return out;
    }
}
