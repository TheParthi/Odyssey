import java.util.*;

class Solution {
    public boolean solve(int[] arr1, int[] arr2, int[] updates) {
        Map<Integer, Integer> have = new HashMap<>();
        for (int u : updates) have.merge(u, 1, Integer::sum);
        for (int i = 0; i < arr1.length; i++) {
            if (arr1[i] != arr2[i]) {
                int left = have.getOrDefault(arr2[i], 0) - 1;
                if (left < 0) return false;
                have.put(arr2[i], left);
            }
        }
        int last = updates[updates.length - 1];
        for (int x : arr2) if (x == last) return true;
        return false;
    }
}
