import java.util.*;

class Solution {
    public int[] solve(int[] arr1, int[] arr2, int[] arr3) {
        List<Integer> out = new ArrayList<>();
        for (int x : arr1) {
            boolean in2 = false;
            for (int y : arr2) if (y == x) in2 = true;
            boolean in3 = false;
            for (int z : arr3) if (z == x) in3 = true;
            if (in2 && in3) out.add(x);
        }
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
