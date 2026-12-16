import java.util.*;

class Solution {
    public String solve(int A, int B) {
        int[] pair = {A, B};
        Arrays.sort(pair);
        if (pair[0] == pair[1]) return "Equal";
        return String.valueOf(pair[1]);
    }
}
