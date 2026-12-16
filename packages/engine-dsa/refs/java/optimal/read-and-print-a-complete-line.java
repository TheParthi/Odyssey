import java.util.*;

class Solution {
    public String solve(String line) {
        String stream = line + "\n";
        int end = stream.indexOf('\n');
        return stream.substring(0, end) + "\n";
    }
}
