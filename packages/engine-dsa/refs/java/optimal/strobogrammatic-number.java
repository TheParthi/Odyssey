import java.util.*;

class Solution {
    public boolean solve(String num) {
        Map<Character, Character> turn = Map.of('0', '0', '1', '1', '6', '9', '8', '8', '9', '6');
        int lo = 0, hi = num.length() - 1;
        while (lo <= hi) {
            Character t = turn.get(num.charAt(lo));
            if (t == null || t != num.charAt(hi)) return false;
            lo++; hi--;
        }
        return true;
    }
}
