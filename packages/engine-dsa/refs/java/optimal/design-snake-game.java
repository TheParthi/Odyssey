import java.util.*;

class Solution {
    public int[] solve(int width, int height, int[][] food, String[] moves) {
        ArrayDeque<Integer> body = new ArrayDeque<>();
        Set<Integer> cells = new HashSet<>();
        body.addLast(0); cells.add(0);
        int eaten = 0;
        boolean over = false;
        int[] out = new int[moves.length];
        for (int k = 0; k < moves.length; k++) {
            if (over) { out[k] = -1; continue; }
            String d = moves[k];
            int head = body.peekLast();
            int r = head / width + (d.equals("D") ? 1 : 0) - (d.equals("U") ? 1 : 0);
            int c = head % width + (d.equals("R") ? 1 : 0) - (d.equals("L") ? 1 : 0);
            if (r < 0 || r >= height || c < 0 || c >= width) { over = true; out[k] = -1; continue; }
            int key = r * width + c;
            if (eaten < food.length && food[eaten][0] == r && food[eaten][1] == c) eaten++;
            else cells.remove(body.pollFirst());
            if (cells.contains(key)) { over = true; out[k] = -1; continue; }
            body.addLast(key); cells.add(key);
            out[k] = eaten;
        }
        return out;
    }
}
