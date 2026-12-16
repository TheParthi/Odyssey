import java.util.*;

class Solution {
    public boolean solve(int[] arr1, int[] arr2) {
        Map<Integer, Integer> stock = new HashMap<>();
        for (int y : arr2) stock.merge(y, 1, Integer::sum);
        for (int x : arr1) {
            int left = stock.getOrDefault(x, 0);
            if (left == 0) return false;
            stock.put(x, left - 1);
        }
        return true;
    }
}
