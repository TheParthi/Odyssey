import java.util.*;

class Solution {
    public double solve(int[] arr1, int[] arr2) {
        int[] merged = new int[arr1.length + arr2.length];
        int i = 0, j = 0, k = 0;
        while (i < arr1.length || j < arr2.length) {
            if (j >= arr2.length || (i < arr1.length && arr1[i] <= arr2[j])) merged[k++] = arr1[i++];
            else merged[k++] = arr2[j++];
        }
        int n = merged.length;
        if (n % 2 == 1) return merged[(n - 1) / 2];
        return ((double) merged[n / 2 - 1] + merged[n / 2]) / 2;
    }
}
