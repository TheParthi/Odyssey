from typing import Optional


def solve(head: Optional[ListNode]) -> Optional[ListNode]:
    def rev(node):
        if node is None or node.next is None:
            return node
        new_head = rev(node.next)
        node.next.next = node
        node.next = None
        return new_head

    return rev(head)
