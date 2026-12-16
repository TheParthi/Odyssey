import java.util.*;

class Solution {
    public String solve(int a, int b) {
        String answer = "";
        if (a > b) answer = "First";
        if (a < b) answer = "Second";
        if (a == b) answer = "Equal";
        return answer;
    }
}
