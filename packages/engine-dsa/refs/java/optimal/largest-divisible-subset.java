import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        int[] a = nums.clone();
        Arrays.sort(a);
        int n = a.length;
        if (n == 0) return new int[0];
        int[] size = new int[n];
        int[] parent = new int[n];
        int end = 0;
        for (int i = 0; i < n; i++) {
            size[i] = 1;
            parent[i] = i;
            for (int j = 0; j < i; j++) {
                if (a[i] % a[j] == 0 && size[j] + 1 > size[i]) {
                    size[i] = size[j] + 1;
                    parent[i] = j;
                }
            }
            if (size[i] > size[end]) end = i;
        }
        int[] out = new int[size[end]];
        int k = out.length - 1;
        out[k--] = a[end];
        while (parent[end] != end) {
            end = parent[end];
            out[k--] = a[end];
        }
        return out;
    }
}
