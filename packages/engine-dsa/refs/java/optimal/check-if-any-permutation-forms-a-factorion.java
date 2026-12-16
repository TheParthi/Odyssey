import java.util.*;

class Solution {
    public boolean solve(int n) {
        int[] fact = {1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880};
        String text = String.valueOf(n);
        long sum = 0;
        for (char ch : text.toCharArray()) sum += fact[ch - '0'];
        char[] want = text.toCharArray();
        char[] got = String.valueOf(sum).toCharArray();
        Arrays.sort(want);
        Arrays.sort(got);
        return Arrays.equals(want, got);
    }
}
