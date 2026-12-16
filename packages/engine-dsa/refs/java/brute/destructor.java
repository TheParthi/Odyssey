import java.util.*;

class HeapStudentB {
    int ptr;

    HeapStudentB(Map<Integer, Integer> heap, int value) {
        ptr = 100 + heap.size();
        heap.put(ptr, value);
    }
}

class Solution {
    public int solve(int a) {
        Map<Integer, Integer> heap = new HashMap<>();
        HeapStudentB s = new HeapStudentB(heap, a);
        int printed = heap.get(s.ptr);
        heap.remove(s.ptr);
        return printed;
    }
}
