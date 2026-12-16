import java.util.*;

class Solution {
    private int count(int[] arr, int v) {
        int c = 0;
        for (int x : arr) {
            if (x == v) c++;
        }
        return c;
    }

    private int surplus(int[] from, int[] other) {
        for (int i = 0; i < from.length; i++) {
            if (count(from, from[i]) > count(other, from[i])) return i;
        }
        return -1;
    }

    public int solve(int[] nums1, int[] nums2) {
        int n = nums1.length;
        int[] a = Arrays.copyOf(nums1, n);
        int[] b = Arrays.copyOf(nums2, n);
        int[] all = new int[2 * n];
        System.arraycopy(a, 0, all, 0, n);
        System.arraycopy(b, 0, all, n, n);
        for (int v : all) {
            if (count(all, v) % 2 == 1) return -1;
        }
        int cost = 0;
        int i = surplus(a, b);
        while (i != -1) {
            int j = surplus(b, a);
            int t = a[i];
            a[i] = b[j];
            b[j] = t;
            cost++;
            i = surplus(a, b);
        }
        return cost;
    }
}
